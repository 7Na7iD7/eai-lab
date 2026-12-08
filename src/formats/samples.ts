import type { Payload } from '../engine/types'

export interface OrderSample {
  id: string
  title: string
  payload: Payload
}

export const ORDER_SAMPLES: OrderSample[] = [
  {
    id: 'simple',
    title: 'سفارش ساده',
    payload: {
      orderId: 'ORD-1001',
      customer: 'Sara Ahmadi',
      amount: 1250000.5,
      region: 'THR',
      type: 'order',
      vip: false,
      bad: false,
      items: [
        { sku: 'A-1024', qty: 2 },
        { sku: 'B-77', qty: 1 },
      ],
    },
  },
  {
    id: 'vip',
    title: 'مشتری VIP',
    payload: {
      orderId: 'ORD-2002',
      customer: 'Reza Karimi',
      amount: 98000000,
      region: 'ISF',
      type: 'order',
      vip: true,
      bad: false,
      items: [{ sku: 'C-9', qty: 12 }],
    },
  },
  {
    id: 'quote',
    title: 'نام با نویسه‌های خاص',
    payload: {
      orderId: 'ORD-3003',
      customer: 'Ali "Ace", <Ltd> & Co',
      amount: 4500.25,
      region: 'SHZ',
      type: 'refund',
      vip: false,
      bad: false,
      items: [
        { sku: 'D-5', qty: 3 },
        { sku: 'E-6', qty: 4 },
        { sku: 'F-7', qty: 5 },
      ],
    },
  },
]

export const ORDER_WSDL = `<?xml version="1.0" encoding="UTF-8"?>
<wsdl:definitions name="OrderService" targetNamespace="urn:eai:order"
    xmlns:wsdl="http://schemas.xmlsoap.org/wsdl/"
    xmlns:soap="http://schemas.xmlsoap.org/wsdl/soap/"
    xmlns:xsd="http://www.w3.org/2001/XMLSchema"
    xmlns:tns="urn:eai:order">
  <wsdl:types>
    <xsd:schema targetNamespace="urn:eai:order">
      <xsd:complexType name="Item">
        <xsd:sequence>
          <xsd:element name="sku" type="xsd:string"/>
          <xsd:element name="qty" type="xsd:int"/>
        </xsd:sequence>
      </xsd:complexType>
      <xsd:element name="SubmitOrder">
        <xsd:complexType>
          <xsd:sequence>
            <xsd:element name="orderId" type="xsd:string"/>
            <xsd:element name="items" type="tns:Item" maxOccurs="unbounded"/>
          </xsd:sequence>
        </xsd:complexType>
      </xsd:element>
      <xsd:element name="SubmitOrderResponse" type="xsd:string"/>
      <xsd:element name="GetOrderStatus" type="xsd:string"/>
      <xsd:element name="GetOrderStatusResponse" type="xsd:string"/>
      <xsd:element name="CancelOrder" type="xsd:string"/>
    </xsd:schema>
  </wsdl:types>
  <wsdl:message name="SubmitOrderIn"><wsdl:part name="parameters" element="tns:SubmitOrder"/></wsdl:message>
  <wsdl:message name="SubmitOrderOut"><wsdl:part name="parameters" element="tns:SubmitOrderResponse"/></wsdl:message>
  <wsdl:message name="GetOrderStatusIn"><wsdl:part name="parameters" element="tns:GetOrderStatus"/></wsdl:message>
  <wsdl:message name="GetOrderStatusOut"><wsdl:part name="parameters" element="tns:GetOrderStatusResponse"/></wsdl:message>
  <wsdl:message name="CancelOrderIn"><wsdl:part name="parameters" element="tns:CancelOrder"/></wsdl:message>
  <wsdl:portType name="OrderPortType">
    <wsdl:operation name="SubmitOrder">
      <wsdl:input message="tns:SubmitOrderIn"/>
      <wsdl:output message="tns:SubmitOrderOut"/>
    </wsdl:operation>
    <wsdl:operation name="GetOrderStatus">
      <wsdl:input message="tns:GetOrderStatusIn"/>
      <wsdl:output message="tns:GetOrderStatusOut"/>
    </wsdl:operation>
    <wsdl:operation name="CancelOrder">
      <wsdl:input message="tns:CancelOrderIn"/>
    </wsdl:operation>
  </wsdl:portType>
  <wsdl:binding name="OrderBinding" type="tns:OrderPortType">
    <soap:binding style="document" transport="http://schemas.xmlsoap.org/soap/http"/>
    <wsdl:operation name="SubmitOrder">
      <soap:operation soapAction="urn:eai:order#SubmitOrder"/>
      <wsdl:input><soap:body use="literal"/></wsdl:input>
      <wsdl:output><soap:body use="literal"/></wsdl:output>
    </wsdl:operation>
    <wsdl:operation name="GetOrderStatus">
      <soap:operation soapAction="urn:eai:order#GetOrderStatus"/>
      <wsdl:input><soap:body use="literal"/></wsdl:input>
      <wsdl:output><soap:body use="literal"/></wsdl:output>
    </wsdl:operation>
    <wsdl:operation name="CancelOrder">
      <soap:operation soapAction="urn:eai:order#CancelOrder"/>
      <wsdl:input><soap:body use="literal"/></wsdl:input>
    </wsdl:operation>
  </wsdl:binding>
  <wsdl:service name="OrderService">
    <wsdl:port name="OrderPort" binding="tns:OrderBinding">
      <soap:address location="http://erp.local/ws/order"/>
    </wsdl:port>
  </wsdl:service>
</wsdl:definitions>
`
